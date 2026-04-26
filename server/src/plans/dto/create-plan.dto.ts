import {
  IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export const PLAN_CATEGORIES = ['Life', 'Health', 'Accident', 'Critical Illness', 'Other'] as const;
export type PlanCategoryWire = typeof PLAN_CATEGORIES[number];

export class CreatePlanDto {
  @ApiProperty({ example: 'Term Life Pro' })
  @IsString()
  name!: string;

  @ApiProperty({ enum: PLAN_CATEGORIES, example: 'Life' })
  @IsIn(PLAN_CATEGORIES as readonly string[])
  category!: PlanCategoryWire;

  @ApiProperty({ example: '₹1,00,00,000' })
  @IsString()
  cover!: string;

  @ApiProperty({ example: '₹12,000/yr' })
  @IsString()
  premium!: string;

  @ApiProperty({ required: false }) @IsOptional() @IsNumber() monthlyPremium?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() quarterlyPremium?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() yearlyPremium?: number;

  @ApiProperty() @IsString() description!: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() tagline?: string;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional() @IsArray() @IsString({ each: true })
  features?: string[];

  @ApiProperty({ example: 'Salaried 25-50' })
  @IsString()
  targetUsers!: string;

  @ApiProperty({ example: 18 })
  @IsInt() @Min(0)
  minAge!: number;

  @ApiProperty({ example: 65 })
  @IsInt() @Min(0)
  maxAge!: number;

  @ApiProperty({ required: false, example: true })
  @IsOptional() @IsBoolean()
  popular?: boolean;

  @ApiProperty({ required: false, description: 'Auto-generated from name if omitted.' })
  @IsOptional() @IsString()
  slug?: string;
}
